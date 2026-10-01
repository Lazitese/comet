// @ts-ignore: Deno environment
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// @ts-ignore
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ----- SIGNATURE MATCHER (Adapted from signatureMatcher.ts) -----

export const SIGNATURE_MATCH_THRESHOLD = 70;

const MATCH_WEIGHTS = {
  trajectory: 0.40,
  directionSequence: 0.25,
  aspectRatio: 0.15,
  pathLength: 0.10,
  complexity: 0.10,
};

const RESAMPLE_POINTS = 128;
const MAX_POINTS = 5000;

interface Point { x: number; y: number; }

interface NormalizedSignature {
  points: Point[]; angles: number[]; aspectRatio: number; pathLength: number; complexity: number;
}

function parseCoordinates(svgPath: string): Point[] {
  if (!svgPath || svgPath.length > 50000) return [];
  const points: Point[] = [];
  const regex = /([ML])\s*([\d.-]+)[,\s]+([\d.-]+)/gi;
  let match;
  let count = 0;
  while ((match = regex.exec(svgPath)) !== null && count < MAX_POINTS) {
    const x = parseFloat(match[2]);
    const y = parseFloat(match[3]);
    if (isFinite(x) && isFinite(y)) {
      if (points.length > 0) {
        const last = points[points.length - 1];
        if (last.x === x && last.y === y) continue;
      }
      points.push({ x, y });
      count++;
    }
  }
  return points;
}

function getPathLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    len += Math.sqrt(dx * dx + dy * dy);
  }
  return len;
}

function resample(points: Point[], n: number): Point[] {
  const I = getPathLength(points) / (n - 1);
  if (I === 0) return Array(n).fill({ ...points[0] });

  let D = 0;
  const resampled: Point[] = [points[0]];
  let i = 1;

  while (i < points.length && resampled.length < n) {
    const pt1 = points[i - 1];
    const pt2 = points[i];
    const d = Math.sqrt(Math.pow(pt2.x - pt1.x, 2) + Math.pow(pt2.y - pt1.y, 2));

    if (D + d >= I) {
      const qx = pt1.x + ((I - D) / d) * (pt2.x - pt1.x);
      const qy = pt1.y + ((I - D) / d) * (pt2.y - pt1.y);
      const q = { x: qx, y: qy };
      resampled.push(q);
      points.splice(i, 0, q);
      D = 0;
    } else {
      D += d;
      i++;
    }
  }
  while (resampled.length < n) resampled.push(points[points.length - 1]);
  return resampled;
}

function normalizeSignature(svgPath: string): NormalizedSignature | null {
  const points = parseCoordinates(svgPath);
  if (points.length < 5) return null;
  const pathLength = getPathLength(points);
  
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const aspectRatio = width / height;

  const resampled = resample(points, RESAMPLE_POINTS);
  const scale = 1 / Math.max(width, height);
  const scaledPoints = resampled.map(p => ({
    x: (p.x - minX) * scale, y: (p.y - minY) * scale
  }));

  const angles: number[] = [];
  for (let i = 1; i < scaledPoints.length; i++) {
    const dx = scaledPoints[i].x - scaledPoints[i - 1].x;
    const dy = scaledPoints[i].y - scaledPoints[i - 1].y;
    let angle = Math.atan2(dy, dx) * (180 / Math.PI);
    if (angle < 0) angle += 360;
    angles.push(angle);
  }

  let complexity = 0;
  for (let i = 1; i < angles.length; i++) {
    const diff = Math.abs(angles[i] - angles[i-1]);
    const angDiff = Math.min(diff, 360 - diff);
    if (angDiff > 90) complexity++;
  }

  return { points: scaledPoints, angles, aspectRatio, pathLength, complexity };
}

function computeDTW(seq1: Point[], seq2: Point[]): number {
  const n = seq1.length, m = seq2.length;
  let prev = new Float64Array(m + 1).fill(Infinity);
  let curr = new Float64Array(m + 1).fill(Infinity);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    curr[0] = Infinity;
    for (let j = 1; j <= m; j++) {
      const dx = seq1[i - 1].x - seq2[j - 1].x;
      const dy = seq1[i - 1].y - seq2[j - 1].y;
      const cost = Math.sqrt(dx * dx + dy * dy);
      curr[j] = cost + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    const temp = prev; prev = curr; curr = temp;
  }
  return prev[m];
}

function computeAngleDTW(angles1: number[], angles2: number[]): number {
  const n = angles1.length, m = angles2.length;
  let prev = new Float64Array(m + 1).fill(Infinity);
  let curr = new Float64Array(m + 1).fill(Infinity);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    curr[0] = Infinity;
    for (let j = 1; j <= m; j++) {
      const diff = Math.abs(angles1[i - 1] - angles2[j - 1]);
      const cost = Math.min(diff, 360 - diff) / 180.0;
      curr[j] = cost + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    const temp = prev; prev = curr; curr = temp;
  }
  return prev[m];
}

function calculateScore(metric: number, best: number, worst: number): number {
  if (metric <= best) return 100;
  if (metric >= worst) return 0;
  return Math.round((1 - (metric - best) / (worst - best)) * 100);
}

function verifySignatureMatch(newSvgPath: string, referenceSvgPath: string | null) {
  if (!referenceSvgPath || referenceSvgPath.trim().length === 0) {
    return { isMatch: false, matchScore: 0, reason: 'MEMBER_NOT_ENROLLED' };
  }
  const newNorm = normalizeSignature(newSvgPath);
  const refNorm = normalizeSignature(referenceSvgPath);
  if (!newNorm || !refNorm) {
    return { isMatch: false, matchScore: 0, reason: 'MALFORMED_SIGNATURE' };
  }

  const dtwDist = computeDTW(newNorm.points, refNorm.points);
  const trajectoryScore = calculateScore(dtwDist, 10, 45); 
  const angleDtwDist = computeAngleDTW(newNorm.angles, refNorm.angles);
  const directionScore = calculateScore(angleDtwDist, 20, 80);
  const aspectRatioDiff = Math.abs(newNorm.aspectRatio - refNorm.aspectRatio) / Math.max(0.1, newNorm.aspectRatio, refNorm.aspectRatio);
  const aspectScore = calculateScore(aspectRatioDiff, 0.1, 1.0);
  const lenDiff = Math.abs(newNorm.pathLength - refNorm.pathLength) / Math.max(1, newNorm.pathLength, refNorm.pathLength);
  const pathLengthScore = calculateScore(lenDiff, 0.1, 0.8);
  const diffComplexity = Math.abs(newNorm.complexity - refNorm.complexity);
  const complexityScore = calculateScore(diffComplexity, 2, 15);

  const finalScore = Math.round(
    trajectoryScore * MATCH_WEIGHTS.trajectory +
    directionScore * MATCH_WEIGHTS.directionSequence +
    aspectScore * MATCH_WEIGHTS.aspectRatio +
    pathLengthScore * MATCH_WEIGHTS.pathLength +
    complexityScore * MATCH_WEIGHTS.complexity
  );

  return { isMatch: finalScore >= SIGNATURE_MATCH_THRESHOLD, matchScore: finalScore, reason: null };
}

// ----- MAIN FUNCTION ENDPOINT -----

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization header');

    const body = await req.json();
    const { meetingId, memberId, newSvgPath, latitude, longitude, locationName } = body;
    if (!meetingId || !memberId || !newSvgPath) {
       return new Response(JSON.stringify({ success: false, error: 'MISSING_PARAMETERS' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    
    // Hard limit on SVG payload side to block abuse/DoS (50k points limit embedded above)
    if (newSvgPath.length > 50000) {
       return new Response(JSON.stringify({ success: false, error: 'SIGNATURE_TOO_LARGE' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Connect to Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Auth client
    const authClient = createClient(supabaseUrl, supabaseAnonKey, { global: { headers: { Authorization: authHeader } } });
    // Root Admin client for DB modifications ONLY IF authorized
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user } } = await authClient.auth.getUser();
    if (!user) throw new Error('USER_NOT_AUTHENTICATED');

    // Identify authenticating Leader identity
    const { data: leaderMember } = await authClient
      .from('members')
      .select('id')
      .eq('auth_user_id', user.id)
      .single();
    
    if (!leaderMember) throw new Error('UNAUTHORIZED_CALLER');
    
    // Confirm leader is actually the leader for this meeting/group
    const { data: meeting } = await authClient
      .from('meetings')
      .select('id, leader_id, status')
      .eq('id', meetingId)
      .single();
      
    if (!meeting || meeting.leader_id !== leaderMember.id) {
       return new Response(JSON.stringify({ success: false, error: 'UNAUTHORIZED_LEADER' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (meeting.status !== 'ACTIVE') {
       return new Response(JSON.stringify({ success: false, error: 'MEETING_NOT_ACTIVE' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Verify target member
    const { data: targetMember } = await adminClient
      .from('members')
      .select('reference_signature')
      .eq('id', memberId)
      .single();
      
    if (!targetMember) {
       return new Response(JSON.stringify({ success: false, error: 'MEMBER_NOT_FOUND' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // EXECUTE MATCH
    const matchResult = verifySignatureMatch(newSvgPath, targetMember.reference_signature);
    if (!matchResult.isMatch) {
       return new Response(JSON.stringify({ success: false, error: 'SIGNATURE_MISMATCH', reason: matchResult.reason, score: matchResult.matchScore }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Signature PASSED. Proceed with Secure Persistence via Service Role.
    // NOTE: This prevents client from bypassing the Edge Function.
    const { error: dbError } = await adminClient
      .from('attendance_records')
      .upsert({
        meeting_id: meetingId,
        member_id: memberId,
        status: 'CHECKED_IN',
        check_in_method: 'SIGNATURE_VERIFIED',
        check_in_at: new Date().toISOString(),
        verified_by: leaderMember.id,
        location_lat: latitude || null,
        location_lon: longitude || null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'meeting_id, member_id' });

    if (dbError) {
      console.error('DB Persistence Error:', dbError);
      return new Response(JSON.stringify({ success: false, error: 'ATTENDANCE_RECORD_FAILED' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Idempotent SUCCESS
    return new Response(JSON.stringify({ success: true, score: matchResult.matchScore }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Signature verification error:', error);
    return new Response(JSON.stringify({ success: false, error: 'VERIFICATION_FAILED' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
