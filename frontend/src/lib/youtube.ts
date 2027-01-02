// 4:3 with black bars, which a 16:9 `object-cover` crops away exactly.
export const resolveVideoThumbnail = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

export const currentDate = () => new Date();
