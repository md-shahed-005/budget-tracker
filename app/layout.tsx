import "@fontsource-variable/dm-sans";
import "./style.css";
export const metadata = {
  title: "Pocketa · Budget Tracker",
  description: "Plan budgets and track everyday expenses.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
