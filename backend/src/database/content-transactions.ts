import { type ClientSession, type Collection, Types } from 'mongoose';

// Writing to the same document makes a concurrent deletion retry its transaction.
export async function lockReference(
  collection: Collection,
  id: string,
  session: ClientSession,
): Promise<boolean> {
  const result = await collection.updateOne(
    { _id: new Types.ObjectId(id) },
    { $inc: { __v: 1 } },
    { session },
  );

  return result.matchedCount === 1;
}
