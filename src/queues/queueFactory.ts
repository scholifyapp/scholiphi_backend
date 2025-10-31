import {
    Processor,
    Queue,
    QueueEvents,
    QueueEventsOptions,
    QueueOptions,
    Worker,
    WorkerOptions,
} from 'bullmq'

import { consoleLog } from '../utils/consoleLog'
import { bullMqConnection } from './bullmq.config'

export const createQueue = <TData = unknown, TResult = void>(
    name: string,
    options?: QueueOptions
): Queue<TData, TResult, string> =>
    new Queue<TData, TResult, string>(name, {
        connection: bullMqConnection,
        ...(options ?? {}),
    })

export const createWorker = <TData = unknown, TResult = void>(
    name: string,
    processor: Processor<TData, TResult>,
    options?: WorkerOptions
): Worker<TData, TResult, string> => {
    const worker = new Worker<TData, TResult, string>(name, processor, {
        connection: bullMqConnection,
        ...(options ?? {}),
    })

    worker.on('failed', (job, error) => {
        consoleLog(
            `Job ${job?.name ?? 'unknown'} failed in queue ${name}: ${error.message}`,
            'error'
        )
    })

    worker.on('error', (error) => {
        consoleLog(`Worker error in queue ${name}: ${error.message}`, 'error')
    })

    worker.on('completed', (job) => {
        consoleLog(
            `Job ${job.name} completed in queue ${name} (id: ${job.id})`,
            'debug'
        )
    })

    return worker
}

export const createQueueEvents = (
    name: string,
    options?: QueueEventsOptions
): QueueEvents => {
    const queueEvents = new QueueEvents(name, {
        connection: bullMqConnection,
        ...(options ?? {}),
    })

    queueEvents.on('failed', ({ jobId, failedReason }) => {
        consoleLog(
            `Queue ${name} detected failed job ${jobId}: ${failedReason}`,
            'error'
        )
    })

    queueEvents.on('waiting', ({ jobId }) => {
        consoleLog(`Job ${jobId} waiting in queue ${name}`, 'debug')
    })

    return queueEvents
}
