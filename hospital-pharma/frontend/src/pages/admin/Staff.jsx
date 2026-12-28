import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import DataTable from "../../components/admin/DataTable";
export default function Staff() {
  const { data, open, confirm, send } = usePortal(),
    [code, setCode] = useState("");
  function edit(r) {
    open({
      title: r ? "Edit pharmacist" : "Add pharmacist",
      initial: r,
      fields: r
        ? [
            ["name", "Name"],
            ["email", "Email", "email"],
          ]
        : [
            ["email", "Email", "email"],
            ["password", "Initial password (12+ characters)", "password"],
          ],
      submit: (d) => {
        if (!r) return send("auth/staff", d);
        if (d.email === r.email) delete d.email;
        return send("staff/" + r._id, d, "PATCH");
      },
    });
  }
  return (
    <>
      <Heading
        title="Staff"
        subtitle="Manage pharmacist access and password requests."
      >
        <button className="primary" onClick={() => edit()}>
          Add pharmacist
        </button>
      </Heading>
      {code && (
        <div className="sheet padded">
          Share privately within 15 minutes. <code>{code}</code>{" "}
          <button onClick={() => setCode("")}>Dismiss</button>
        </div>
      )}
      <DataTable
        rows={data.staff}
        search={(r) => r.email + " " + r.name}
        columns={[
          [
            "Staff member",
            (r) => (
              <>
                {r.name || r.email}
                {r.name && <small>{r.email}</small>}
              </>
            ),
          ],
          ["Role", "role"],
          [
            "Permissions",
            (r) =>
              r.role === "admin"
                ? "All"
                : [
                    ["canBill", "Billing"],
                    ["canStock", "Stock"],
                    ["canReview", "Review"],
                  ].map(([k, l]) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={r[k] !== false}
                        onChange={() =>
                          confirm("Change " + l + " permission?", r.email, () =>
                            send(
                              "staff/" + r._id,
                              { [k]: r[k] === false },
                              "PATCH",
                            ),
                          )
                        }
                      />
                      {l}
                    </label>
                  )),
          ],
          [
            "Status",
            (r) => (
              <span className={"badge " + (!r.active ? "bad" : "")}>
                {r.active ? "Active" : "Inactive"}
              </span>
            ),
          ],
          [
            "Actions",
            (r) =>
              r.role === "admin" ? (
                "—"
              ) : (
                <div className="buttons">
                  <button onClick={() => edit(r)}>Edit</button>
                  <button
                    onClick={() =>
                      confirm(
                        r.active ? "Deactivate account?" : "Activate account?",
                        r.email,
                        () =>
                          send(
                            "staff/" + r._id,
                            { active: !r.active },
                            "PATCH",
                          ),
                      )
                    }
                  >
                    {r.active ? "Deactivate" : "Activate"}
                  </button>
                  {r.resetRequestedAt && r.active && (
                    <button
                      onClick={() =>
                        confirm(
                          "Issue a reset code?",
                          "Confirm you verified the identity of " + r.email,
                          async () =>
                            setCode(
                              (await send("staff/" + r._id + "/reset-code", {}))
                                .token,
                            ),
                        )
                      }
                    >
                      Issue reset code
                    </button>
                  )}
                </div>
              ),
          ],
        ]}
      />
    </>
  );
}
