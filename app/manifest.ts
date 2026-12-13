import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Internet's Time Capsule",
    short_name: "Time Capsule",
    description: "Leave a message for the future. Opens January 1, 2027.",
    start_url: "/",
    display: "browser",
    background_color: "#07080d",
    theme_color: "#07080d",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
  };
}
