export interface GadgetBase {
  label?: string;
}
export interface GadgetOptions extends GadgetBase {
  maxZoom?: number;
  attribution?: string;
}
