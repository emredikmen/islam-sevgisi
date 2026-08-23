/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3ObjectStorageAdapter } from './s3-object-storage.adapter';

jest.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: jest.fn() }));

describe('S3ObjectStorageAdapter', () => {
  const options = { bucket: 'bucket', region: 'eu-central-1', forcePathStyle: true, publicBaseUrl: 'https://media.example.com/', uploadUrlTtlSeconds: 900 };

  it('maps presigned PUT URL and required content-type header', async () => {
    jest.mocked(getSignedUrl).mockResolvedValue('https://signed.example/put');
    const adapter = new S3ObjectStorageAdapter(options);
    await expect(adapter.createPresignedUpload('media/user/id', 'image/jpeg', 123)).resolves.toEqual({
      url: 'https://signed.example/put', headers: { 'Content-Type': 'image/jpeg' },
    });
    expect(getSignedUrl).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ input: expect.objectContaining({ Bucket: 'bucket', Key: 'media/user/id', ContentType: 'image/jpeg', ContentLength: 123 }) }), { expiresIn: 900 });
  });

  it('maps HEAD metadata', async () => {
    const adapter = new S3ObjectStorageAdapter(options);
    clientSend(adapter).mockResolvedValue({ ContentLength: 42, ContentType: 'video/mp4' });
    await expect(adapter.headObject('media/key')).resolves.toEqual({ sizeBytes: 42, contentType: 'video/mp4' });
  });

  it.each(['NotFound', 'NoSuchKey'])('maps provider %s to missing object', async (name) => {
    const adapter = new S3ObjectStorageAdapter(options);
    clientSend(adapter).mockRejectedValue(Object.assign(new Error(), { name }));
    await expect(adapter.headObject('media/key')).resolves.toBeNull();
  });

  it('does not swallow unexpected provider errors', async () => {
    const adapter = new S3ObjectStorageAdapter(options);
    clientSend(adapter).mockRejectedValue(new Error('provider unavailable'));
    await expect(adapter.headObject('media/key')).rejects.toThrow('provider unavailable');
  });

  it('safely encodes every public storage-key segment', () => {
    const adapter = new S3ObjectStorageAdapter(options);
    expect(adapter.getPublicUrl('media/user/a b?#.jpg')).toBe('https://media.example.com/media/user/a%20b%3F%23.jpg');
  });
});

function clientSend(adapter: S3ObjectStorageAdapter): jest.Mock {
  const client = (adapter as unknown as { client: { send: jest.Mock } }).client;
  client.send = jest.fn();
  return client.send;
}
