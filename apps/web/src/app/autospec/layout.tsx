import { ProductFrame } from "@/components/edition";
import "./home.css";
import "./inside.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ProductFrame site="autospec">{children}</ProductFrame>;
}
