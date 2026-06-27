import { useState } from "react";

type Props = {
  title: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
};

function CollapsibleSection({
  title,
  defaultOpen = true,
  children,
}: Props) {

  const [open, setOpen] =
    useState(defaultOpen);

  return (
    <section className="pcs-card">

      <div
        style={{
          cursor: "pointer",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
        onClick={() => setOpen(!open)}
      >

        <div
  className="pcs-section-header"
>
  {title}
</div>

        <span>
          {open ? "▼" : "▶"}
        </span>

      </div>

      {open && children}

    </section>
  );
}

export default CollapsibleSection;