/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Drive photo-sharing page is a static site in public/shared-photos.
  async rewrites() {
    return [
      { source: "/shared-photos", destination: "/shared-photos/index.html" },
      { source: "/shared-photos/", destination: "/shared-photos/index.html" },
      // Short links to one shared folder: /shared-photos/<folder-name>
      { source: "/shared-photos/:slug", destination: "/shared-photos/index.html" },
    ];
  },
};

export default nextConfig;
