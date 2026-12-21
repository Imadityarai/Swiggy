import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
export const metadata = {
  title: "MessMate • Swiggy Student",
  description: "Share delivery for dinner sides at NIT Patna",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
