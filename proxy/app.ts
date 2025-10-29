import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import fetch from 'node-fetch';

const CORS_HEADERS = {
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'OPTIONS,GET',
};
const API_URL = 'https://quickstats.nass.usda.gov/api/api_GET';

const normalizeParams = (params: Record<string, unknown>): Record<string, string[]> => {
    const result: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(params)) {
        result[key] = Array.isArray(value) ? value : [String(value)];
    }

    return result;
};

const generateQueryString = (params: Record<string, string[]>): string => {
    const queryString = Object.entries(params)
        .map(([key, values]) => {
            return values.map((value) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&');
        })
        .join('&');

    return queryString;
};

export const lambdaHandler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    if (event.httpMethod.toUpperCase() == 'OPTIONS') {
        return {
            statusCode: 200,
            headers: CORS_HEADERS,
            body: '',
        };
    }

    const apiKey = process.env.API_KEY;

    if (!apiKey) {
        const error = 'No API_KEY found in environment variables!';
        console.log(error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                message: error,
            }),
        };
    }

    const normalizedParams = normalizeParams({
        ...event.multiValueQueryStringParameters,
        key: apiKey,
        format: 'JSON',
    });
    const query = generateQueryString(normalizedParams);
    const url = `${API_URL}?${query}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        const body = JSON.stringify(data);

        return {
            statusCode: 200,
            body,
            headers: CORS_HEADERS,
        };
    } catch (err) {
        console.log(err);
        return {
            statusCode: 500,
            headers: CORS_HEADERS,
            body: JSON.stringify({
                message: err || 'Unknown error',
            }),
        };
    }
};
