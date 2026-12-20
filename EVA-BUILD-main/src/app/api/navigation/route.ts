import { NextResponse } from "next/server";
import { toUserErrorResponse } from "@/lib/security/errors";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim();
    const lat = url.searchParams.get("lat");
    const lon = url.searchParams.get("lon");

    if (q) {
      const osmUrl = new URL("https://nominatim.openstreetmap.org/search");
      osmUrl.searchParams.set("q", q);
      osmUrl.searchParams.set("format", "jsonv2");
      osmUrl.searchParams.set("limit", "6");
      osmUrl.searchParams.set("addressdetails", "1");
      osmUrl.searchParams.set("countrycodes", "in");

      const res = await fetch(osmUrl.toString(), {
        headers: {
          "User-Agent": "EVA-Accessibility-Platform/1.0 (GAPX.INDIA)",
        },
        next: { revalidate: 300 },
      });
      if (!res.ok) {
        return NextResponse.json({ error: "Location search is temporarily unavailable." }, { status: 502 });
      }
      const data = (await res.json()) as Array<{
        place_id: number;
        display_name: string;
        lat: string;
        lon: string;
        type: string;
      }>;
      return NextResponse.json({
        source: "OpenStreetMap Nominatim (verified public map data)",
        results: data.map((item) => ({
          id: String(item.place_id),
          name: item.display_name,
          lat: Number(item.lat),
          lon: Number(item.lon),
          type: item.type,
        })),
      });
    }

    if (lat && lon) {
      const latNum = Number(lat);
      const lonNum = Number(lon);
      if (Number.isNaN(latNum) || Number.isNaN(lonNum)) {
        return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
      }
      const query = `[out:json][timeout:12];(node["amenity"~"hospital|pharmacy|clinic|bus_station|toilets|bank|police"](around:1500,${latNum},${lonNum});node["railway"="station"](around:2500,${latNum},${lonNum}););out body 15;`;
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "EVA-Accessibility-Platform/1.0 (GAPX.INDIA)",
        },
        body: new URLSearchParams({ data: query }),
      });
      if (!res.ok) {
        return NextResponse.json({ error: "Nearby places lookup is temporarily unavailable." }, { status: 502 });
      }
      const data = (await res.json()) as {
        elements?: Array<{
          id: number;
          lat: number;
          lon: number;
          tags?: Record<string, string>;
        }>;
      };
      const places = (data.elements ?? [])
        .filter((el) => el.tags?.name)
        .map((el) => ({
          id: String(el.id),
          name: el.tags?.name || "Unnamed place",
          category: el.tags?.amenity || el.tags?.railway || "place",
          wheelchair: el.tags?.wheelchair || "not verified in map data",
          lat: el.lat,
          lon: el.lon,
        }));

      return NextResponse.json({
        source: "OpenStreetMap Overpass API",
        places,
      });
    }

    return NextResponse.json({ error: "Provide a search query or coordinates." }, { status: 400 });
  } catch (err) {
    const res = toUserErrorResponse(err, "Navigation lookup failed.");
    return NextResponse.json(res.body, { status: res.status });
  }
}
