/**
 * Abstract Identity Verification & Biometrics Interface
 * 
 * NOTE: Production implementation will plug into an authorized biometric vendor 
 * (e.g. AWS Rekognition, Azure Face, FaceTec, or On-Device ML).
 * For development & staging, MockVerificationProvider simulates camera liveness checks.
 */

export interface FaceEnrollmentResult {
  success: boolean;
  referenceId: string;
  qualityScore: number;
  error?: string;
}

export interface FaceVerificationResult {
  isMatch: boolean;
  confidenceScore: number;
  livenessPassed: boolean;
  riskFlags: string[];
  latencyMs: number;
  error?: string;
}

export interface IdentityVerificationProvider {
  name: string;
  isMock: boolean;
  enrollFace(memberId: string, imageBase64: string): Promise<FaceEnrollmentResult>;
  verifyFace(referenceId: string, liveImageBase64: string): Promise<FaceVerificationResult>;
  checkLiveness(videoFrameBase64: string): Promise<{ isLive: boolean; score: number }>;
}

export class MockVerificationProvider implements IdentityVerificationProvider {
  name = "MockBiometricEngine (Dev Only)";
  isMock = true;

  async enrollFace(memberId: string, imageBase64: string): Promise<FaceEnrollmentResult> {
    // Simulate biometric enrollment calculation
    await new Promise((res) => setTimeout(res, 600));
    
    if (!imageBase64 || imageBase64.length < 50) {
      return {
        success: false,
        referenceId: "",
        qualityScore: 0,
        error: "Insufficient image data for face enrollment",
      };
    }

    return {
      success: true,
      referenceId: `mock_ref_${memberId}_${Date.now()}`,
      qualityScore: 0.94,
    };
  }

  async verifyFace(referenceId: string, liveImageBase64: string): Promise<FaceVerificationResult> {
    await new Promise((res) => setTimeout(res, 800));

    if (!liveImageBase64 || liveImageBase64.length < 50) {
      return {
        isMatch: false,
        confidenceScore: 0,
        livenessPassed: false,
        riskFlags: ["NO_FACE_DETECTED"],
        latencyMs: 800,
        error: "No clear face detected in camera frame",
      };
    }

    return {
      isMatch: true,
      confidenceScore: 0.96,
      livenessPassed: true,
      riskFlags: [],
      latencyMs: 800,
    };
  }

  async checkLiveness(videoFrameBase64: string): Promise<{ isLive: boolean; score: number }> {
    await new Promise((res) => setTimeout(res, 400));
    return {
      isLive: true,
      score: 0.98,
    };
  }
}

// Global default provider instance
export const activeVerificationProvider: IdentityVerificationProvider = new MockVerificationProvider();
