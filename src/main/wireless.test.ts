import { ipcMain } from 'electron'
import { afterEach, assert, expect, it, vi } from 'vitest'
import { runProcess, type ProcessResult } from './process'

const { send } = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('electron', () => ({
  app: {
    isPackaged: false,
    requestSingleInstanceLock: () => true,
    whenReady: () => Promise.resolve(),
    on: vi.fn(),
  },
  ipcMain: { handle: vi.fn() },
  nativeTheme: { shouldUseDarkColors: false, on: vi.fn() },
  BrowserWindow: class {
    webContents = { send, on: vi.fn(), setWindowOpenHandler: vi.fn() }
    removeMenu = vi.fn()
    on = vi.fn()
    loadFile = vi.fn()
    isDestroyed = () => false
  },
}))

vi.mock('./store', () => ({
  readConfig: () => ({ theme: 'system', customScrcpyPath: null }),
}))

vi.mock('./paths', () => ({
  resolveTools: () => ({ adb: 'adb', scrcpy: 'scrcpy', custom: false }),
  toolEnv: () => ({}),
}))

vi.mock('./process')

afterEach(() => vi.useRealTimers())

it('publishes a fresh ready phone before resolving Wi-Fi connection when a device scan is already running', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  const host = '192.168.1.20'
  const port = '39651'
  const serial = `${host}:${port}`
  const run = vi.mocked(runProcess)
  let finishStaleScan!: (result: ProcessResult) => void
  let finishFreshScan!: (result: ProcessResult) => void
  const staleScan = new Promise<ProcessResult>((resolve) => {
    finishStaleScan = resolve
  })
  const freshScan = new Promise<ProcessResult>((resolve) => {
    finishFreshScan = resolve
  })
  run.mockReturnValueOnce(staleScan)
  run.mockResolvedValueOnce({ code: 0, stdout: `connected to ${serial}\n`, stderr: '' })
  run.mockResolvedValueOnce({ code: 0, stdout: '', stderr: '' })
  run.mockReturnValueOnce(freshScan)

  await import('./index')
  await vi.waitFor(() => expect(run).toHaveBeenCalledWith('adb', ['devices', '-l'], expect.anything()))

  const connect = vi.mocked(ipcMain.handle).mock.calls.find(([channel]) => channel === 'wifi:connect')?.[1]
  assert(connect, 'The Wi-Fi connection handler should be registered')
  const onResult = vi.fn()
  const connection = Promise.resolve(connect({} as Electron.IpcMainInvokeEvent, { host, port })).then(onResult)
  await vi.waitFor(() => expect(run).toHaveBeenCalledWith('adb', ['-s', serial, 'wait-for-device'], expect.anything()))

  finishStaleScan({ code: 0, stdout: 'List of devices attached\n', stderr: '' })
  await vi.waitFor(() => expect(run).toHaveBeenNthCalledWith(4, 'adb', ['devices', '-l'], expect.anything()))
  expect(send).toHaveBeenCalledWith('devices:updated', { devices: [], error: null })
  expect(onResult).not.toHaveBeenCalled()

  finishFreshScan({ code: 0, stdout: `List of devices attached\n${serial} device model:Pixel_8\n`, stderr: '' })
  await connection

  expect(send).toHaveBeenLastCalledWith('devices:updated', {
    devices: [{ serial, state: 'device', connection: 'wifi', model: 'Pixel 8' }],
    error: null,
  })
  expect(onResult).toHaveBeenCalledWith({ ok: true, message: `Connected to ${serial}.` })
  expect(send.mock.invocationCallOrder.at(-1)).toBeLessThan(onResult.mock.invocationCallOrder[0])
})
