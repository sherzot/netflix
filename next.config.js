/** @type {import('next').NextConfig} */
const nextConfig = {
    // Keep generated JavaScript in browse/dist out of the App Router.
    pageExtensions: ["tsx", "ts"],
    images: {
        remotePatterns: [
            {protocol: "https", hostname: "*"},
            {protocol: "http", hostname: "*"}
        ]
    }
}

module.exports = nextConfig
