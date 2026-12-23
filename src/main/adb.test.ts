import { beforeEach, describe, expect, it, vi } from 'vitest'
import { connectWifi, disconnectWifi } from './adb'
import { runProcess } from './process'

vi.mock('./process')

const adb = 'adb'
const host = '192.168.1.20'
const port = '39651'
const target = `${host}:${port}`
const run = vi.mocked(runProcess)

beforeEach(() => {
  run.mockReset()
})

describe('Wi-Fi connection status', () => {
  it.each(['connected to', 'already connected to'])('waits for the requested phone after adb says %s', async (status) => {
    run.mockResolvedValueOnce({ code: 0, stdout: `${status} ${target}\r\n`, stderr: '' })
    run.mockResolvedValueOnce({ code: 0, stdout: '', stderr: '' })

    await expect(connectWifi(adb, host, port)).resolves.toEqual({ ok: true, message: `Connected to ${target}.` })
    expect(run).toHaveBeenNthCalledWith(2, adb, ['-s', target, 'wait-for-device'], expect.anything())
  })

  it('reports a phone that never comes online as a failure', async () => {
    run.mockResolvedValueOnce({ code: 0, stdout: `connected to ${target}\n`, stderr: '' })
    run.mockResolvedValueOnce({ code: null, stdout: '', stderr: '', error: 'The command timed out.' })

    await expect(connectWifi(adb, host, port)).resolves.toMatchObject({ ok: false })
  })

  it('rejects an error line that contains success wording even when adb exits successfully', async () => {
    run.mockResolvedValueOnce({ code: 0, stdout: '', stderr: 'error: device is already connected to another host\n' })

    await expect(connectWifi(adb, host, port)).resolves.toMatchObject({ ok: false })
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('reports an unsuccessful disconnect as a failure', async () => {
    run.mockResolvedValueOnce({ code: 1, stdout: '', stderr: `error: no such device '${target}'` })

    await expect(disconnectWifi(adb, target, [{
      serial: target, model: 'Android phone', state: 'device', connection: 'wifi',
    }])).resolves.toMatchObject({ ok: false })
  })
})
