import { ui } from "../../services/labels";
import { Component } from "react";
export default class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert">
        <strong>
          {this.props.title} {ui("could not be displayed.")}
        </strong>
        <p>
          {ui(
            "Retry loading the records. If this continues, check that both project folders are from the same release.",
          )}{" "}
        </p>
        <button onClick={this.props.retry}>{ui("Retry")}</button> ·{" "}
        <a href="#staff/dashboard">{ui("Dashboard")}</a>
      </div>
    );
  }
}
