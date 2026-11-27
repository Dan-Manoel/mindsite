import Footer1 from "@/components/footers/Footer1";

export default function layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Footer1 />
    </>
  );
}
