'use client';

import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';

type ProcessingStatus = 'idle' | 'processing' | 'success' | 'error';

export default function Home() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMessage('仅支持 PNG/JPG/WebP 格式');
      setStatus('error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('文件大小不能超过 10MB');
      setStatus('error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setOriginalImage(e.target?.result as string);
      setProcessedImage(null);
      setStatus('idle');
      setErrorMessage('');
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const processImage = useCallback(async () => {
    if (!originalImage) return;

    setStatus('processing');
    setErrorMessage('');

    try {
      const response = await fetch(originalImage);
      const blob = await response.blob();
      const file = new File([blob], 'image.png', { type: blob.type });

      const formData = new FormData();
      formData.append('image', file);

      const result = await fetch('/api/remove-bg', {
        method: 'POST',
        body: formData,
      });

      if (!result.ok) {
        const errorData = await result.json();
        throw new Error(errorData.error || '处理失败');
      }

      const resultBlob = await result.blob();
      const resultUrl = URL.createObjectURL(resultBlob);
      setProcessedImage(resultUrl);
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : '处理图片时发生错误');
    }
  }, [originalImage]);

  const downloadImage = useCallback(() => {
    if (!processedImage) return;

    const link = document.createElement('a');
    link.href = processedImage;
    link.download = 'removed-bg.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [processedImage]);

  const reset = useCallback(() => {
    setOriginalImage(null);
    setProcessedImage(null);
    setStatus('idle');
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 to-purple-700 flex flex-col items-center py-8 px-4">
      <h1 className="text-3xl md:text-4xl font-bold text-white mb-8">
        🖼️ 图片背景去除器
      </h1>

      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-lg overflow-hidden">
        {!originalImage && (
          <div
            className={`p-12 border-2 border-dashed m-6 rounded-xl transition-colors cursor-pointer ${isDragging ? 'border-purple-500 bg-purple-50' : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50'}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={handleUploadClick}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="text-center">
              <div className="text-6xl mb-4">📁</div>
              <p className="text-gray-600 text-lg">点击选择文件或拖拽图片到这里</p>
              <p className="text-gray-400 text-sm mt-2">支持 PNG、JPG、WebP，最大 10MB</p>
            </div>
          </div>
        )}

        {originalImage && (
          <div className="p-6">
            {status === 'processing' && (
              <div className="text-center py-4">
                <div className="text-2xl mb-2">⚙️</div>
                <p className="text-purple-600 font-medium">正在处理中...</p>
                <p className="text-gray-400 text-sm">请稍候</p>
              </div>
            )}

            {status === 'error' && (
              <div className="text-center py-4">
                <div className="text-2xl mb-2">❌</div>
                <p className="text-red-500 font-medium">{errorMessage}</p>
              </div>
            )}

            {(status === 'idle' || status === 'success') && (
              <>
                <div className="flex flex-col md:flex-row items-center justify-center gap-8 mb-6">
                  <div className="text-center">
                    <p className="text-gray-500 mb-2 font-medium">原图</p>
                    <div className="relative w-48 h-48 md:w-64 md:h-64 bg-gray-100 rounded-xl overflow-hidden border">
                      <Image src={originalImage} alt="Original" fill className="object-contain" />
                    </div>
                  </div>

                  <div className="text-3xl text-gray-400">➜</div>

                  <div className="text-center">
                    <p className="text-gray-500 mb-2 font-medium">结果图</p>
                    <div className="relative w-48 h-48 md:w-64 md:h-64 bg-gray-100 rounded-xl overflow-hidden border" style={{ backgroundColor: '#fff', backgroundImage: 'linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px' }}>
                      {processedImage ? (
                        <Image src={processedImage} alt="Processed" fill className="object-contain" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <span className="text-sm">等待处理</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  {!processedImage ? (
                    <button
                      onClick={processImage}
                      className="px-8 py-3 bg-gradient-to-r from-purple-500 to-purple-700 text-white font-medium rounded-xl hover:from-purple-600 hover:to-purple-800 transition-all shadow-md hover:shadow-lg"
                    >
                      去除背景
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={downloadImage}
                        className="px-8 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-xl hover:from-green-600 hover:to-green-700 transition-all shadow-md hover:shadow-lg"
                      >
                        📥 下载图片
                      </button>
                      <button
                        onClick={reset}
                        className="px-8 py-3 bg-gray-100 text-gray-600 font-medium rounded-xl hover:bg-gray-200 transition-all"
                      >
                        处理新图片
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <p className="text-white/60 text-sm mt-8">无需安装，浏览器直出透明背景图</p>
    </div>
  );
}
