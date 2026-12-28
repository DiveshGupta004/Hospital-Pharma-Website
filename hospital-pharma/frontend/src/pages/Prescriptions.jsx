import { ArrowRight } from "lucide-react";
import Page from "../components/Page";

export default function Prescriptions() {
  return (
    <Page title="Prescription support">
      <p>
        Bring your current prescription, identification and a list of medicines
        you take. Check with the pharmacy about required documents before your
        visit.
      </p>
      <a className="btn mt-6" href="#patient">
        Open patient portal
      </a>{" "}
      <a className="link mt-6" href="#contact">
        Contact the pharmacy <ArrowRight />
      </a>
    </Page>
  );
}
