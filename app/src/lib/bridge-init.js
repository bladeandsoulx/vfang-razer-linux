const LOCAL_COMMANDS = [
  ['get_ui_settings', 'uiSettings'],
  ['get_display', 'display'],
  ['get_panel', 'panel']
];

function messageFor(error) {
  return error instanceof Error ? error.message : String(error ?? 'Command failed');
}

/** Keep asynchronous snapshots and commands from replacing newer state. */
export function createSnapshotRevisionGuard() {
  const revisions = new Map();
  const observedRevisions = new Map();
  const confirmedCommands = new Map();
  let nextCommand = 0;

  function mark(key) {
    revisions.set(key, (revisions.get(key) ?? 0) + 1);
    observedRevisions.set(key, (observedRevisions.get(key) ?? 0) + 1);
  }

  return {
    capture() {
      return new Map(revisions);
    },
    mark,
    publishLocal(key, value, publishValue) {
      mark(key);
      publishValue(value);
    },
    captureCommand(key) {
      // Supersede startup snapshots already in flight, without publishing an
      // optimistic value. Responses are ordered separately from observed events
      // so an older command finishing first cannot suppress a newer response.
      revisions.set(key, (revisions.get(key) ?? 0) + 1);
      return { key, observed: observedRevisions.get(key) ?? 0, sequence: ++nextCommand };
    },
    publishCommand(captured, value, publishValue) {
      const { key, observed, sequence } = captured;
      if ((observedRevisions.get(key) ?? 0) !== observed ||
          sequence <= (confirmedCommands.get(key) ?? 0)) return false;
      confirmedCommands.set(key, sequence);
      revisions.set(key, (revisions.get(key) ?? 0) + 1);
      publishValue(value);
      return true;
    },
    publish(state, captured, publishValue) {
      for (const [key, value] of Object.entries(state)) {
        if ((revisions.get(key) ?? 0) === (captured.get(key) ?? 0)) {
          publishValue(key, value);
        }
      }
    }
  };
}

/** Load each independent startup command even if another one fails. */
export async function loadBridgeSnapshot(invoke, publish = () => {}) {
  const state = {};
  const issues = [];

  async function load(command, key) {
    try {
      state[key] = await invoke(command);
      return { [key]: state[key] };
    } catch (error) {
      issues.push({ command, message: messageFor(error) });
      return {};
    }
  }

  // Publish the daemon snapshot together so the UI sees matching compatibility
  // and controls, without waiting for display discovery or panel probing.
  async function loadDaemon() {
    const [connection, version] = await Promise.all([
      load('daemon_connected', 'connected'),
      load('get_version_info', 'versionInfo')
    ]);
    const status = connection.connected ? await load('get_status', 'status') : {};
    publish({ ...connection, ...version, ...status });
  }

  await Promise.all([
    loadDaemon(),
    ...LOCAL_COMMANDS.map(async ([command, key]) => publish(await load(command, key)))
  ]);
  return { state, issues };
}

/** Load and publish startup state only when no newer event superseded it. */
export async function loadAndPublishBridgeSnapshot(invoke, revisions, publish) {
  const captured = revisions.capture();
  return loadBridgeSnapshot(invoke, (partial) => revisions.publish(partial, captured, publish));
}
