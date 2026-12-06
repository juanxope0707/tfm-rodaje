import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Cabecera } from "@/components/cabecera";
import { Pie } from "@/components/pie";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Del guion al rodaje",
    template: "%s · Del guion al rodaje",
  },
  description:
    "Sube tu guion y obtén el desglose, las localizaciones, las necesidades, el plan de rodaje y las hojas de cada persona del equipo.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e7eef7" },
    { media: "(prefers-color-scheme: dark)", color: "#070d18" },
  ],
};

// Pone la clase "dark" antes de pintar: lo guardado por el usuario o, si no, lo del sistema.
// ADR-008 y guía de Next 16 "Preventing flash before hydration".
const TEMA_SCRIPT = `(function(){try{var t=localStorage.getItem("tema");var d=t?t==="oscuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body className={`${jakarta.variable} flex min-h-dvh flex-col`}>
        <div aria-hidden className="fondo-vidrio" />
        <Cabecera />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 md:px-6">{children}</main>
        <Pie />
      </body>
    </html>
  );
}
