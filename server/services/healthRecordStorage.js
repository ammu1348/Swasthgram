const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const applicationRoot = path.resolve(__dirname, "..", "..");

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

function configuredRoot() {
  const configuredPath = process.env.HEALTH_RECORD_STORAGE_DIR?.trim();
  if (!configuredPath) return null;
  if (!path.isAbsolute(configuredPath)) {
    throw new Error("HEALTH_RECORD_STORAGE_DIR must be an absolute path.");
  }

  const resolvedPath = path.resolve(configuredPath);
  if (isWithin(applicationRoot, resolvedPath)) {
    throw new Error("HEALTH_RECORD_STORAGE_DIR must be outside the application directory.");
  }
  return resolvedPath;
}

async function privateRoot() {
  const root = configuredRoot();
  if (!root) {
    const error = new Error("Private health-record storage is not configured.");
    error.code = "STORAGE_NOT_CONFIGURED";
    throw error;
  }

  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  const resolvedRoot = await fs.realpath(root);
  if (isWithin(applicationRoot, resolvedRoot)) {
    throw new Error("HEALTH_RECORD_STORAGE_DIR must resolve outside the application directory.");
  }
  await fs.chmod(resolvedRoot, 0o700);
  return resolvedRoot;
}

function isConfigured() {
  return Boolean(configuredRoot());
}

async function save(buffer) {
  const root = await privateRoot();
  const storageKey = randomUUID();
  await fs.writeFile(path.join(root, storageKey), buffer, {
    flag: "wx",
    mode: 0o600,
  });
  return storageKey;
}

async function read(storageKey) {
  if (typeof storageKey !== "string" || !/^[a-f0-9-]{36}$/i.test(storageKey)) {
    throw new Error("Invalid health-record storage reference.");
  }
  const root = await privateRoot();
  return fs.readFile(path.join(root, storageKey));
}

async function remove(storageKey) {
  if (typeof storageKey !== "string" || !/^[a-f0-9-]{36}$/i.test(storageKey)) {
    throw new Error("Invalid health-record storage reference.");
  }
  const root = await privateRoot();
  await fs.unlink(path.join(root, storageKey));
}

module.exports = { isConfigured, save, read, remove };
