// splits items into arrays of at most `size` elements
export function splitIntoChunks(items, size) {
    if (!Number.isInteger(size) || size <= 0) {
        throw new RangeError(`Chunk size must be a positive integer, got ${size}`);
    }
    const chunks = [];
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
    }
    return chunks;
}
