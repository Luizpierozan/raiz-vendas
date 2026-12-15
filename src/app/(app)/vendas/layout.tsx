export default function LayoutVendas({ children, modal }: LayoutProps<"/vendas">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
