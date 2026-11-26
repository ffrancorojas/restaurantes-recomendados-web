import type { ExportNotice } from './components';

export type ExportRestaurantsParams = {
  token: string;
  setExporting: (exporting: boolean) => void;
  setExportNotice: (notice: ExportNotice) => void;
};

export type ExportRestaurantsFile = (params: ExportRestaurantsParams) => Promise<void>;
