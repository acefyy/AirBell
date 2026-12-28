import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AirBell School Planner",
    short_name: "AirBell",
    description:
      "Plan outdoor school activities around the air quality forecast.",
    id: "/",
    scope: "/",
    display: "standalone",
    start_url: "/",
    background_color: "#f8fafc",
    theme_color: "#2563eb",
    icons: [
      ...[192, 512].map((n) => ({
        src: "/bell" + n + ".png",
        sizes: n + "x" + n,
        type: "image/png",
      })),
      {
        src: "/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
