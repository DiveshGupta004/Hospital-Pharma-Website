import { Component } from "react";
import { t } from "../services/language";

export default class StaffBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="wrap section" role="alert">
        <h2>{t("Staff workspace unavailable", "कर्मचारी पैनल उपलब्ध नहीं है")}</h2>
        <p>
          {t(
            "Reload the workspace. If this continues, check that Vite is running and the frontend files are up to date.",
            "पैनल फिर लोड करें। समस्या बनी रहे तो Vite और फ़्रंटएंड फ़ाइलों का संस्करण जाँचें।",
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-5">
          <button className="btn" onClick={() => window.location.reload()}>
            {t("Reload workspace", "पैनल फिर लोड करें")}
          </button>
          <button className="link" onClick={this.props.logout}>
            {t("Sign out", "लॉग आउट")}
          </button>
        </div>
      </section>
    );
  }
}
