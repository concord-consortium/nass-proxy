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

  const query = querystring.stringify({...params, key: apiKey, format: "JSON"});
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
        message: err || "Unknown error",
      }),
    };
  }
};
