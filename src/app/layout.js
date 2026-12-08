import "./globals.css";
import localFont from "next/font/local";
import { Instrument_Serif } from "next/font/google";
import Header from "./components/Header";
import Footer from "./components/Footer";

const sans = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-sans", weight: "100 900" });
const mono = localFont({ src: "./fonts/GeistMonoVF.woff", variable: "--font-mono", weight: "100 900" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif" });

export const metadata = {
  metadataBase: new URL("https://geraldogosal.netlify.app"),
  title: { default: "Geraldo Gosal — Designer, developer & photographer", template: "%s · Geraldo Gosal" },
  description: "Portfolio of Geraldo Gosal, an interaction designer, developer and photographer based in Sydney, AU.",
  openGraph: { title: "Geraldo Gosal", description: "Designer, developer & photographer in Sydney.", images: ["/assets/images/gallery/about.jpg"] },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#f2eee6" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body>
        <a href="#main" className="skip">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
