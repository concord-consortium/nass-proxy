import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import fetch from 'node-fetch';
import querystring from "node:querystring";

type QueryParams = {[name: string]: string};

const CORS_HEADERS = {
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "OPTIONS,GET"
};
const API_URL = "https://quickstats.nass.usda.gov/api/api_GET"

const cache = new Map<string,string>();

export const lambdaHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {

  if (event.httpMethod.toUpperCase() == "OPTIONS") {
    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: ""
    }
  }

  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    const error = "No API_KEY found in environment variables!"
    console.log(error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: error,
      }),
    };
  }

  // get the clened and sorted params
  const params = (event.queryStringParameters || {}) as QueryParams;
  delete params.key;
  delete params.format;
  const paramKeys = Object.keys(params);
  const sortedParams = paramKeys.sort().reduce<QueryParams>((acc, cur) => {
    acc[cur] = params[cur];
    return acc;
  }, {});

  const cacheKey = querystring.stringify(sortedParams);
  const query = querystring.stringify({...sortedParams, key: apiKey, format: "JSON"});
  const url = `${API_URL}?${query}`;

  try {
    let body = cache.get(cacheKey) || "{}";
    const cacheHit = cache.has(cacheKey);

    if (cacheHit) {
      console.log(`CACHE HIT: ${cacheKey}`);
    } else {
      console.log(`CACHE MISS: ${cacheKey}`);
      const response = await fetch(url);
      const data = await response.json();
      body = JSON.stringify(data);
      cache.set(cacheKey, body);
    }

    return {
      statusCode: 200,
      body,
      headers: {
        ...CORS_HEADERS,
        "X-Query-Cache-Hit": cacheHit
      }
    };
  } catch (err) {
    console.log(err);
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        message: err || "Unknown error",
      }),
    };
  }
};
