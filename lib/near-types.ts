/** what the finder's server side sends and its browser side draws */
export interface FoundBridge {
  id: string;
  name: string;
  /** road and crossing under a name */
  under: string;
  lat: number;
  lon: number;
  /** 0 poor, 1 fair, 2 good, -1 not rated or not in the inventory */
  cond: number;
  year: number | null;
  ft: number | null;
  page: boolean;
  st: string;
  /** 1 well known, 2 on the National Register, 4 covered */
  kinds: number;
}

export interface Found {
  known: FoundBridge[];
  near: FoundBridge[];
  historic: FoundBridge[];
  covered: FoundBridge[];
  poor: FoundBridge[];
  /** bridges within ten miles */
  within10: number;
}

export interface Place {
  label: string;
  lat: number;
  lon: number;
  href?: string;
}
