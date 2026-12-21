import type { ComponentType, SVGProps } from "react";
import * as qrModule from "react-qr-code";

export interface QRCodeProps extends SVGProps<SVGSVGElement> {
  value: string;
  size?: number;
}

// react-qr-code 2.0.x is CommonJS and this package ships as ESM ("type":
// "module"). Under Node's interop rules, which webpack applies to such
// packages, `import QRCode from "react-qr-code"` is the whole exports object
// rather than the component, and rendering it throws React error #130. The
// named export is the component everywhere; its types only declare a default.
const { QRCode: Named, default: Default } = qrModule as unknown as {
  QRCode?: ComponentType<QRCodeProps>;
  default: ComponentType<QRCodeProps>;
};

export const QRCode = Named ?? Default;
