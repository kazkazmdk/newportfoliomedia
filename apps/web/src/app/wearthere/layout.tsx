import { ProductFrame } from "@/components/edition";
import "./home.css";
import "./inside.css";
import "./fitting.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ProductFrame site="wearthere">{children}</ProductFrame>;
}
