import { ui } from "../../services/labels";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Insights from "../../pharmaPlus/Insights";
import Closing from "../../pharmaPlus/Closing";
import Heading from "../../components/admin/Heading";
import Tabs from "../../components/common/Tabs";
import DataTable from "../../components/admin/DataTable";
import RevenueChart from "../../components/admin/RevenueChart";
import { money, date } from "../../services/portal";
export default function Reports() {
  const { data } = usePortal(),
    [tab, set] = useState("Daily");
  const daily = data["sales/revenue"].items;
  const refunds = data.sales
    .flatMap((s) =>
      s.refunds.map((r) => ({
        ...r,
        currency: s.currency,
        bill: s.invoiceNumber || s.reference,
      })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <>
      <Heading
        title={ui("Reports")}
        subtitle={ui("Revenue is grouped by UTC date and currency.")}
      />
      <Insights />
      <Closing />
      <div className="duo">
        <RevenueChart items={daily} />
        <div className="sheet padded">
          <h2>{ui("Inventory at cost")}</h2>
          <h1>{money(data.dashboard.valueMinor)}</h1>
          <p>
            {data.dashboard.available} {ui("available units")}
          </p>
          <p>
            {data.dashboard.unpricedUnits} {ui("units without a recorded cost")}
          </p>
        </div>
      </div>
      <Tabs
        options={["Daily", "Monthly", "Returns"]}
        value={tab}
        onChange={set}
      />
      {tab === "Returns" ? (
        <DataTable
          rows={refunds}
          search={(r) => r.bill + " " + r.reason}
          columns={[
            ["Invoice", "bill"],
            ["Date", (r) => date(r.at)],
            ["Units", "quantity"],
            ["Reason", "reason"],
            ["Refund", (r) => money(r.amountMinor, r.currency)],
          ]}
        />
      ) : (
        <DataTable
          key={tab}
          rows={[
            ...(tab === "Daily"
              ? daily
              : data["sales/revenue?period=month"].items),
          ].reverse()}
          columns={[
            ["Period", "period"],
            ["Gross", (r) => money(r.grossMinor, r.currency)],
            ["Refunds", (r) => money(r.refundMinor, r.currency)],
            ["Net", (r) => money(r.netMinor, r.currency)],
          ]}
        />
      )}
    </>
  );
}
