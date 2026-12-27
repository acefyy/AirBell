import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AirBell School Planner",
    short_name: "AirBell",
    display: "standalone",
    start_url: "/",
    background_color: "#ffffff",
    theme_color: "#105eda",
    icons: [192, 512].map((n) => ({
      src: "/bell" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
    })),
  };
}
