<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Webstronauts\Unpoly\Unpoly as UnpolyMiddleware;
class Unpoly
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        (new UnpolyMiddleware)->decorateResponse($request, $response);
        return $response;
    }
}
