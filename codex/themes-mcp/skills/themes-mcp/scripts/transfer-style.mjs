// Run in the host with its two authenticated MCP transports. Return only the local pin.
export async function transferStyle({ source, id, revision }, callTool) {
  if (!['themes', 'adcut'].includes(source) || !Number.isSafeInteger(revision) || revision < 1) {
    throw new Error('Select a source app and a positive revision.');
  }
  const destination = source === 'themes' ? 'adcut' : 'themes';
  async function call(app, operation, args) {
    const result = await callTool(app, { name: app + '_style_' + operation, arguments: args });
    if (result.isError) throw new Error(app + ' style ' + operation + ' failed.');
    if (result.structuredContent) return result.structuredContent;
    const part = result.content?.find(item => item.type === 'text');
    if (!part) throw new Error('Missing style result.');
    return JSON.parse(part.text);
  }
  const envelope = await call(source, 'export', { id, revision });
  const origin = envelope.payload?.origin;
  if (origin?.app !== source || origin.styleId !== id || origin.revision !== revision ||
      !/^[a-f0-9]{64}$/.test(envelope.digest)) throw new Error('Unexpected source revision.');
  const saved = await call(destination, 'import', { envelope });
  if (saved.importDigest !== envelope.digest || saved.parent?.app !== source ||
      saved.parent.styleId !== id || saved.parent.revision !== revision ||
      typeof saved.id !== 'string' || !Number.isSafeInteger(saved.revision) || saved.revision < 1) {
    throw new Error('Imported revision did not match the selected source.');
  }
  return { app: destination, id: saved.id, revision: saved.revision, parent: origin };
}
