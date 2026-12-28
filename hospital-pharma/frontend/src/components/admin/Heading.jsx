export default function Heading({ title, subtitle, children }) {
  return (
    <div className="heading row">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
