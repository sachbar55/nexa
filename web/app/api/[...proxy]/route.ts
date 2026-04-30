import { NextRequest, NextResponse } from 'next/server';

// Server-side proxy URL — use Docker internal name in container, localhost for local dev
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// In Next.js 15, params is a Promise that must be awaited in Route Handlers.
type Params = Promise<{ proxy: string[] }>;

export async function GET(request: NextRequest, { params }: { params: Params }) {
  return proxyRequest(request, (await params).proxy, 'GET');
}

export async function POST(request: NextRequest, { params }: { params: Params }) {
  return proxyRequest(request, (await params).proxy, 'POST');
}

export async function PUT(request: NextRequest, { params }: { params: Params }) {
  return proxyRequest(request, (await params).proxy, 'PUT');
}

export async function DELETE(request: NextRequest, { params }: { params: Params }) {
  return proxyRequest(request, (await params).proxy, 'DELETE');
}

export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  return proxyRequest(request, (await params).proxy, 'PATCH');
}

async function proxyRequest(
  request: NextRequest,
  pathSegments: string[],
  method: string
): Promise<NextResponse> {
  const path = pathSegments.join('/');
  const searchParams = request.nextUrl.searchParams.toString();
  const targetUrl = `${BACKEND_URL}/${path}${searchParams ? `?${searchParams}` : ''}`;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Forward Authorization header if present
  const authHeader = request.headers.get('Authorization');
  if (authHeader) {
    headers['Authorization'] = authHeader;
  }

  const init: RequestInit = { method, headers };
  if (!['GET', 'HEAD'].includes(method)) {
    const body = await request.text();
    if (body) init.body = body;
  }

  try {
    const response = await fetch(targetUrl, init);
    const data = await response.text();

    return new NextResponse(data, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('Content-Type') ?? 'application/json',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Backend unavailable', message: `Cannot connect to ${BACKEND_URL}` },
      { status: 503 }
    );
  }
}
