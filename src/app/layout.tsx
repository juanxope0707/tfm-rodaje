import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import { Cabecera } from "@/components/cabecera";
import { Pie } from "@/components/pie";
import "./globals.css";

// Claqueta (ADR-013): rótulos estrechos, texto legible y números de código de tiempo.
const rotulo = Barlow_Condensed({ variable: "--font-rotulo", subsets: ["latin"], weight: ["500", "600", "700"] });
const texto = Barlow({ variable: "--font-texto", subsets: ["latin"], weight: ["400", "500", "600"] });
const codigo = JetBrains_Mono({ variable: "--font-codigo", subsets: ["latin"], weight: ["400", "500"] });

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
    { media: "(prefers-color-scheme: light)", color: "#efede8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0b" },
  ],
};

// Pone la clase "dark" antes de pintar: lo guardado por el usuario o, si no, la claqueta negra.
// ADR-013 y guía de Next 16 "Preventing flash before hydration".
const TEMA_SCRIPT = `(function(){try{var t=localStorage.getItem("tema");document.documentElement.classList.toggle("dark",t?t==="oscuro":true)}catch(e){document.documentElement.classList.add("dark")}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_SCRIPT }} />
      </head>
      <body className={`${rotulo.variable} ${texto.variable} ${codigo.variable} flex min-h-dvh flex-col`}>
        <div aria-hidden className="fondo-vidrio" />
        <Cabecera />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 md:px-6">{children}</main>
        <Pie />
      </body>
    </html>
  );
}
