import { createLibraryConfig } from "../../vite.config.shared.mjs";

const external = [/^react($|\/)/, /^@tanuden\/kumoha($|\/)/, /^use-sync-external-store($|\/)/];

export default createLibraryConfig(__dirname, external);
