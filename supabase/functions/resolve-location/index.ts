import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const ARCGIS_URL = "https://services8.arcgis.com/oTalEaSXAuyNT7xf/ArcGIS/rest/services/Ethiopia_AdminBoundaries/FeatureServer/0/query";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { latitude, longitude } = await req.json();

    if (latitude === undefined || longitude === undefined) {
      return new Response(
        JSON.stringify({ error: "Missing latitude or longitude" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const queryParams = new URLSearchParams({
      outFields: "KK_NAME,UK_NAME,R_NAME,Z_NAME,W_NAME,RK_NAME",
      geometry: `${longitude},${latitude}`,
      geometryType: "esriGeometryPoint",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      returnGeometry: "false",
      f: "json"
    });

    const arcGisRes = await fetch(`${ARCGIS_URL}?${queryParams.toString()}`);
    if (!arcGisRes.ok) {
      throw new Error(`ArcGIS responded with status: ${arcGisRes.status}`);
    }

    const data = await arcGisRes.json();
    
    if (!data.features || data.features.length === 0) {
      return new Response(JSON.stringify({ 
        latitude, 
        longitude, 
        country: "Ethiopia",
        region: null,
        city: null,
        subCity: null,
        woreda: null,
        kebele: null,
        source: "ArcGIS-Ethiopia_AdminBoundaries",
        resolvedAt: new Date().toISOString()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const attr = data.features[0].attributes;
    
    let region = attr.R_NAME?.trim() || null;
    let city = attr.Z_NAME?.trim() || null; 
    let subCity = null;
    let woreda = attr.W_NAME?.trim() || null;
    let kebele = attr.UK_NAME?.trim() || attr.RK_NAME?.trim() || null;

    // Fix empty string logic from ArcGIS
    if (city === "") city = null;
    if (woreda === "") woreda = null;
    if (kebele === "") kebele = null;

    // Special parsing for Addis Ababa based on ArcGIS exact fields
    if (region?.toLowerCase().includes("addis")) {
      region = "Addis Ababa";
      city = "Addis Ababa";
      subCity = attr.KK_NAME?.trim() || null;
      if (subCity === "") subCity = null;
      woreda = attr.W_NAME?.trim() || null;
      if (woreda === "") woreda = null;
      kebele = attr.UK_NAME?.trim() || null;
      if (kebele === "") kebele = null;
    }

    const result = {
      latitude,
      longitude,
      country: "Ethiopia",
      region,
      city,
      subCity,
      woreda,
      kebele,
      source: "ArcGIS-Ethiopia_AdminBoundaries",
      resolvedAt: new Date().toISOString()
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
