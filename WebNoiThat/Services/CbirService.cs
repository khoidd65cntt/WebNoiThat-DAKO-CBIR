using System.Collections.Concurrent;
using System.Text.Json;
using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using SixLabors.ImageSharp.Processing;

namespace WebNoiThat.Services
{
    public class ImageFeatureVector
    {
        public int MaHinhAnh { get; set; }
        public string DuongDanAnh { get; set; } = string.Empty;
        public long LastWriteTicks { get; set; }
        public float AspectRatio { get; set; } = 1f;
        public float[] HsvHist { get; set; } = Array.Empty<float>();
        public float[] Hog { get; set; } = Array.Empty<float>();
        public float[] Spatial { get; set; } = Array.Empty<float>();
        public float[] Embedding { get; set; } = Array.Empty<float>();
    }

    public class CbirService : IDisposable
    {
        private readonly IWebHostEnvironment _env;
        private readonly ConcurrentDictionary<int, ImageFeatureVector> _cache = new();
        private readonly object _fileLock = new();
        private readonly object _sessionLock = new();
        private static readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(5) };
        private InferenceSession? _session;
        private string _inputName = "input";
        private bool _cacheLoaded = false;

        public CbirService(IWebHostEnvironment env)
        {
            _env = env;
        }

        private string CachePath => Path.Combine(_env.ContentRootPath, "App_Data", "cbir-vectors.json");
        private string ModelPath => Path.Combine(_env.ContentRootPath, "App_Data", "models", "mobilenetv2-12.onnx");

        private InferenceSession GetSession()
        {
            if (_session != null) return _session;
            lock (_sessionLock)
            {
                if (_session != null) return _session;
                if (!File.Exists(ModelPath))
                {
                    throw new FileNotFoundException($"Chưa tìm thấy file model AI tại: {ModelPath}");
                }
                _session = new InferenceSession(ModelPath);
                _inputName = _session.InputMetadata.Keys.First();
                return _session;
            }
        }

        public void EnsureCacheLoaded()
        {
            if (_cacheLoaded) return;
            lock (_fileLock)
            {
                if (_cacheLoaded) return;
                if (File.Exists(CachePath))
                {
                    try
                    {
                        var json = File.ReadAllText(CachePath);
                        var items = JsonSerializer.Deserialize<List<ImageFeatureVector>>(json);
                        if (items != null)
                        {
                            foreach (var item in items)
                            {
                                _cache[item.MaHinhAnh] = item;
                            }
                        }
                    }
                    catch { }
                }
                _cacheLoaded = true;
            }
        }

        public void SaveCache()
        {
            lock (_fileLock)
            {
                var dir = Path.GetDirectoryName(CachePath)!;
                Directory.CreateDirectory(dir);
                var json = JsonSerializer.Serialize(_cache.Values.ToList());
                File.WriteAllText(CachePath, json);
            }
        }

        public ImageFeatureVector? GetOrExtractForProductImage(int maHinhAnh, string duongDanAnh, out bool newlyExtracted)
        {
            EnsureCacheLoaded();
            newlyExtracted = false;

            if (string.IsNullOrWhiteSpace(duongDanAnh)) return null;

            bool isUrl = duongDanAnh.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
                || duongDanAnh.StartsWith("https://", StringComparison.OrdinalIgnoreCase);

            long ticks = 1;
            string fullPath = "";

            if (!isUrl)
            {
                string relative = duongDanAnh.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                fullPath = Path.Combine(_env.WebRootPath, relative);
                if (!File.Exists(fullPath)) return null;
                ticks = File.GetLastWriteTimeUtc(fullPath).Ticks;
            }

            if (_cache.TryGetValue(maHinhAnh, out var existing) &&
                existing.DuongDanAnh == duongDanAnh &&
                existing.LastWriteTicks == ticks &&
                existing.Embedding != null &&
                existing.Embedding.Length == 1000)
            {
                return existing;
            }

            try
            {
                Image<Rgba32> img;
                if (isUrl)
                {
                    var bytes = _http.GetByteArrayAsync(duongDanAnh).GetAwaiter().GetResult();
                    img = Image.Load<Rgba32>(bytes);
                }
                else
                {
                    img = Image.Load<Rgba32>(fullPath);
                }

                using (img)
                {
                    var vec = ExtractFeatures(img);
                    vec.MaHinhAnh = maHinhAnh;
                    vec.DuongDanAnh = duongDanAnh;
                    vec.LastWriteTicks = ticks;
                    _cache[maHinhAnh] = vec;
                    newlyExtracted = true;
                    return vec;
                }
            }
            catch
            {
                return null;
            }
        }

        public ImageFeatureVector ExtractFromStream(Stream stream)
        {
            using var img = Image.Load<Rgba32>(stream);
            return ExtractFeatures(img);
        }

        public double ComputeSimilarity(ImageFeatureVector a, ImageFeatureVector b)
        {
            double simSemantic = Cosine(a.Embedding, b.Embedding);
            double simHsv = Cosine(a.HsvHist, b.HsvHist);

            double combined = 0.80 * simSemantic + 0.20 * simHsv;
            if (combined < 0) combined = 0;
            if (combined > 1) combined = 1;
            return combined;
        }

        private ImageFeatureVector ExtractFeatures(Image<Rgba32> source)
        {
            using var work = source.Clone();
            work.Mutate(x => x.AutoOrient());

            float aspectRatio = (float)work.Width / Math.Max(1, work.Height);

            using var aiImg = work.Clone(x => x.Resize(new ResizeOptions
            {
                Size = new Size(224, 224),
                Mode = ResizeMode.Crop
            }));

            var tensor = new DenseTensor<float>(new[] { 1, 3, 224, 224 });
            float[] mean = { 0.485f, 0.456f, 0.406f };
            float[] std = { 0.229f, 0.224f, 0.225f };

            for (int y = 0; y < 224; y++)
            {
                for (int x = 0; x < 224; x++)
                {
                    Rgba32 p = aiImg[x, y];
                    tensor[0, 0, y, x] = (p.R / 255f - mean[0]) / std[0];
                    tensor[0, 1, y, x] = (p.G / 255f - mean[1]) / std[1];
                    tensor[0, 2, y, x] = (p.B / 255f - mean[2]) / std[2];
                }
            }

            var session = GetSession();
            var inputs = new List<NamedOnnxValue>
            {
                NamedOnnxValue.CreateFromTensor(_inputName, tensor)
            };

            float[] embedding;
            using (var results = session.Run(inputs))
            {
                var raw = results.First().AsEnumerable<float>().ToArray();
                embedding = new float[raw.Length];
                for (int i = 0; i < raw.Length; i++)
                {
                    embedding[i] = raw[i] > 0f ? raw[i] : 0f;
                }
            }

            NormalizeL2(embedding);

            var hsvHist = ExtractHsvHistogram(aiImg);

            return new ImageFeatureVector
            {
                AspectRatio = aspectRatio,
                Embedding = embedding,
                HsvHist = hsvHist
            };
        }

        private static float[] ExtractHsvHistogram(Image<Rgba32> img)
        {
            var hsvHist = new float[12 * 4 * 4];
            int w = img.Width;
            int h = img.Height;

            for (int y = 0; y < h; y += 2)
            {
                for (int x = 0; x < w; x += 2)
                {
                    Rgba32 p = img[x, y];
                    RgbToHsv(p.R, p.G, p.B, out float hue, out float sat, out float val);
                    int hBin = Math.Min(11, (int)(hue / 30f));
                    int sBin = Math.Min(3, (int)(sat * 4f));
                    int vBin = Math.Min(3, (int)(val * 4f));
                    hsvHist[hBin * 16 + sBin * 4 + vBin] += 1f;
                }
            }

            NormalizeL2(hsvHist);
            return hsvHist;
        }

        private static void RgbToHsv(byte rByte, byte gByte, byte bByte, out float h, out float s, out float v)
        {
            float r = rByte / 255f;
            float g = gByte / 255f;
            float b = bByte / 255f;
            float max = MathF.Max(r, MathF.Max(g, b));
            float min = MathF.Min(r, MathF.Min(g, b));
            float delta = max - min;

            v = max;
            s = max <= 0.0001f ? 0f : delta / max;

            if (delta <= 0.0001f) h = 0f;
            else if (max == r) h = 60f * (((g - b) / delta) % 6f);
            else if (max == g) h = 60f * (((b - r) / delta) + 2f);
            else h = 60f * (((r - g) / delta) + 4f);

            if (h < 0f) h += 360f;
        }

        private static void NormalizeL2(float[] vec)
        {
            float sum = 0f;
            for (int i = 0; i < vec.Length; i++) sum += vec[i] * vec[i];
            float norm = MathF.Sqrt(sum);
            if (norm > 1e-6f)
            {
                for (int i = 0; i < vec.Length; i++) vec[i] /= norm;
            }
        }

        private static double Cosine(float[] a, float[] b)
        {
            int len = Math.Min(a.Length, b.Length);
            double dot = 0;
            for (int i = 0; i < len; i++) dot += a[i] * b[i];
            return dot;
        }

        public void Dispose()
        {
            _session?.Dispose();
        }
    }
}