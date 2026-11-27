import { useEffect, useState } from "react";
import legacyMarkup from "./legacy.html?raw";

export default function App() {
  const [startupError, setStartupError] = useState("");

  useEffect(() => {
    import("./legacy/app.js").catch((error) => {
      console.error("Could not start the portfolio:", error);
      setStartupError("The portfolio could not start. Check the browser console for details.");
    });
  }, []);

  return (
    <>
      {startupError && <p className="startup-error" role="alert">{startupError}</p>}
      <div id="legacy-app" dangerouslySetInnerHTML={{ __html: legacyMarkup }} />
    </>
  );
}
