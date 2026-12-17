import { BrowserRouter } from "react-router-dom";
import { MetaPixelEvents } from "@/components/MetaPixelEvents";
import { Edition3Routes } from "@/edition3/Edition3Routes";

const App = () => (
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <MetaPixelEvents />
    <Edition3Routes />
  </BrowserRouter>
);

export default App;
