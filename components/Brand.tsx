import Image from "next/image";
import { FlightLink } from "./PageFlight";
export function Brand() {
  return (
    <FlightLink href="/" className="brand">
      <Image
        src="/mark.svg"
        alt="AirBell"
        width={144}
        height={40}
        unoptimized
        loading="eager"
      />
    </FlightLink>
  );
}
