import { NextResponse } from 'next/server';

const BASE_ARCGIS_URL = "https://services8.arcgis.com/oTalEaSXAuyNT7xf/ArcGIS/rest/services/Ethiopia_AdminBoundaries/FeatureServer";

export async function POST(req: Request) {
  try {
    const { latitude, longitude } = await req.json();

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: "Missing latitude or longitude" }, { status: 400 });
    }

    const commonParams = {
      geometry: `${longitude},${latitude}`,
      geometryType: "esriGeometryPoint",
      inSR: "4326",
      spatialRel: "esriSpatialRelIntersects",
      returnGeometry: "false",
      f: "json"
    };

    const makeQuery = async (layer: number, outFields: string) => {
      const queryParams = new URLSearchParams({ ...commonParams, outFields });
      const url = `${BASE_ARCGIS_URL}/${layer}/query?${queryParams.toString()}`;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return null;
        const data = await res.json();
        if (data.features && data.features.length > 0) {
          return data.features[0].attributes;
        }
      } catch (e) {
        console.warn(`Layer ${layer} fetch failed:`, e);
      }
      return null;
    };

    let region: string | null = null;
    let city: string | null = null;
    let subCity: string | null = null;
    let woreda: string | null = null;
    let kebele: string | null = null;

    // Layer 0: Kebeles
    const attr0 = await makeQuery(0, "KK_NAME,UK_NAME,R_NAME,Z_NAME,W_NAME,RK_NAME");
    if (attr0) {
      region = attr0.R_NAME?.trim() || null;
      city = attr0.Z_NAME?.trim() || null;
      subCity = attr0.KK_NAME?.trim() || null;
      woreda = attr0.W_NAME?.trim() || null;
      kebele = attr0.UK_NAME?.trim() || attr0.RK_NAME?.trim() || null;
    } else {
      // Layer 1: Woredas
      const attr1 = await makeQuery(1, "REGIONNAME,ZONENAME,WOREDANAME");
      if (attr1) {
        region = attr1.REGIONNAME?.trim() || null;
        city = attr1.ZONENAME?.trim() || null;
        // WOREDANAME in Addis Layer 1 stands for Sub-city, but in other regions it's actual Woreda
        if (region?.toLowerCase().includes("addis")) {
           subCity = attr1.WOREDANAME?.trim() || null;
        } else {
           woreda = attr1.WOREDANAME?.trim() || null;
        }
      } else {
        // Layer 2: Zones
        const attr2 = await makeQuery(2, "REGIONNAME,ZONENAME");
        if (attr2) {
          region = attr2.REGIONNAME?.trim() || null;
          city = attr2.ZONENAME?.trim() || null;
        } else {
          // Layer 3: Regions
          const attr3 = await makeQuery(3, "REGIONNAME");
          if (attr3) {
            region = attr3.REGIONNAME?.trim() || null;
          }
        }
      }
    }

    if (city === "") city = null;
    if (subCity === "") subCity = null;
    if (woreda === "") woreda = null;
    if (kebele === "") kebele = null;
    if (region === "") region = null;

    // Specific Addis Ababa cleanup
    if (region?.toLowerCase().includes("addis")) {
      region = "Addis Ababa";
      city = "Addis Ababa";
      
      // If SubCity is still missing but we have it mislabelled somewhere
      if (!subCity && woreda?.toLowerCase().includes("ketema")) {
        subCity = woreda;
        woreda = null;
      }

      // In layer 0, UK_NAME contains woreda names
      if (!woreda && kebele) {
          // leave kebele as is because UK_NAME combines them, e.g. "01/02/03"
      }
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

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
