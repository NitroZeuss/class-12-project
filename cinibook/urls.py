import mimetypes
import os
import re
from pathlib import Path

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, HttpResponse
from django.urls import include, path
from django.views.static import serve

FRONTEND_DIR = settings.BASE_DIR / 'frontend'
MEDIA_DIR = (FRONTEND_DIR / 'media').resolve()


def serve_media(request, path):
    """Serve frontend media assets with HTTP Range support for smooth video playback."""
    target = (MEDIA_DIR / path).resolve()
    if not target.is_relative_to(MEDIA_DIR) or not target.is_file():
        raise Http404('Media file not found.')

    range_header = request.META.get('HTTP_RANGE', '').strip()
    if not range_header:
        response = serve(request, path, document_root=MEDIA_DIR)
        response['Accept-Ranges'] = 'bytes'
        return response

    file_size = target.stat().st_size
    match = re.match(r'bytes=(\d*)-(\d*)', range_header)
    if not match:
        return HttpResponse(status=416)

    start_str, end_str = match.groups()
    start = int(start_str) if start_str else 0
    end = int(end_str) if end_str else file_size - 1
    end = min(end, file_size - 1)
    if start > end or start >= file_size:
        resp = HttpResponse(status=416)
        resp['Content-Range'] = f'bytes */{file_size}'
        return resp

    length = end - start + 1
    content_type, _ = mimetypes.guess_type(str(target))
    fh = open(target, 'rb')
    fh.seek(start)

    def ranged_iterator(file_obj, remaining, chunk_size=65536):
        try:
            while remaining > 0:
                chunk = file_obj.read(min(chunk_size, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
                yield chunk
        finally:
            file_obj.close()

    response = FileResponse(
        ranged_iterator(fh, length),
        status=206,
        content_type=content_type or 'application/octet-stream',
    )
    response['Content-Length'] = str(length)
    response['Content-Range'] = f'bytes {start}-{end}/{file_size}'
    response['Accept-Ranges'] = 'bytes'
    return response


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('bookings.urls')),
    path('api/auth/', include('djoser.urls')),
    path('api/auth/', include('djoser.urls.jwt')),
    path('', serve, {'document_root': FRONTEND_DIR, 'path': 'index.html'}),
    path('index.html', serve, {'document_root': FRONTEND_DIR, 'path': 'index.html'}),
    path('booking.html', serve, {'document_root': FRONTEND_DIR, 'path': 'booking.html'}),
    path('book/', serve, {'document_root': FRONTEND_DIR, 'path': 'booking.html'}),
    path('style.css', serve, {'document_root': FRONTEND_DIR, 'path': 'style.css'}),
    path('core.js', serve, {'document_root': FRONTEND_DIR, 'path': 'core.js'}),
    path('landing.js', serve, {'document_root': FRONTEND_DIR, 'path': 'landing.js'}),
    path('app.js', serve, {'document_root': FRONTEND_DIR, 'path': 'app.js'}),
    path('media/<path:path>', serve_media),
]
