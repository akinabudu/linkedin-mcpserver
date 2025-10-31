import { LinkedInClient } from './client.js';
import { logger } from '../utils/logger.js';
import { readFile } from 'fs/promises';

export class LinkedInMedia {
  constructor(private client: LinkedInClient) {}

  /**
   * Upload image to LinkedIn
   */
  async uploadImage(imagePath: string): Promise<string> {
    logger.info('Uploading image to LinkedIn', { imagePath });

    // Step 1: Register upload
    const personUrn = await (this.client as any).getPersonUrn();
    
    const registerRequest = {
      registerUploadRequest: {
        recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
        owner: personUrn,
        serviceRelationships: [{
          relationshipType: 'OWNER',
          identifier: 'urn:li:userGeneratedContent',
        }],
      },
    };

    const registerResponse = await (this.client as any).request('/assets?action=registerUpload', {
      method: 'POST',
      body: JSON.stringify(registerRequest),
    }) as any;

    const uploadUrl = registerResponse.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].uploadUrl;
    const asset = registerResponse.value.asset;

    logger.debug('Upload registered', { asset, uploadUrl });

    // Step 2: Upload image binary
    const imageBuffer = await readFile(imagePath);

    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/octet-stream',
      },
      body: imageBuffer as any,
    });

    if (!uploadResponse.ok) {
      const error = await uploadResponse.text();
      logger.error('Failed to upload image', undefined, { error });
      throw new Error('Image upload failed');
    }

    logger.info('Image uploaded successfully', { asset });

    return asset;
  }

  /**
   * Upload multiple images
   */
  async uploadImages(imagePaths: string[]): Promise<string[]> {
    logger.info('Uploading multiple images', { count: imagePaths.length });

    const uploadPromises = imagePaths.map(path => this.uploadImage(path));
    const assets = await Promise.all(uploadPromises);

    return assets;
  }
}
