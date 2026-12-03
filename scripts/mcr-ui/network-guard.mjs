import net from 'node:net'
import dgram from 'node:dgram'

const loopback = new Set(['localhost', '127.0.0.1', '::1', '::ffff:127.0.0.1'])
const denied = (host) => Object.assign(new Error(`MCR UI acceptance blocked network destination ${host}`), { code: 'MCR_NETWORK_BLOCKED' })
const connect = net.Socket.prototype.connect

net.Socket.prototype.connect = function (...args) {
    const [options, host] = Array.isArray(args[0]) ? args[0] : args
    if (typeof options === 'object' && options?.path) return connect.apply(this, args)
    if (typeof options === 'string' && !/^\d+$/.test(options)) return connect.apply(this, args)
    const remote = typeof options === 'object' ? options?.host : host
    if (typeof remote === 'string' && !loopback.has(remote.toLowerCase())) throw denied(remote)
    return connect.apply(this, args)
}

const udpConnect = dgram.Socket.prototype.connect
dgram.Socket.prototype.connect = function (port, address, callback) {
    if (typeof address === 'string' && !loopback.has(address.toLowerCase())) throw denied(address)
    return udpConnect.call(this, port, address, callback)
}
const send = dgram.Socket.prototype.send
dgram.Socket.prototype.send = function (...args) {
    const address = args.slice(1).find((argument) => typeof argument === 'string')
    if (address && !loopback.has(address.toLowerCase())) throw denied(address)
    return send.apply(this, args)
}
