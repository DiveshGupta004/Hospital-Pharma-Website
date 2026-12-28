import Logo from "./Logo";

export default function Footer({ site }) {
  return (
    <footer>
      <div className="wrap flex flex-wrap items-center justify-between gap-6">
        <Logo site={site} />
        <a href="#contact">Contact pharmacy</a>
        <a href="#medicines">Medicine catalog</a>
      </div>
    </footer>
  );
}
