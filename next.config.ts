import type { NextConfig } from "next";
import { securityHeaders } from "./src/config/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Évalué au BUILD : changer NEXT_PUBLIC_SUPABASE_URL exige un nouveau build.
  // Offre « centres » retirée : les anciens liens mènent aux packs.
  async redirects() {
    return [
      { source: "/center", destination: "/packs", permanent: false },
      { source: "/join/:path*", destination: "/packs", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          dev: process.env.NODE_ENV === "development",
        }),
      },
    ];
  },
};

export default nextConfig;
