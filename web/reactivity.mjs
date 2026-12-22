// Ignore obsolete responses and invalidate pending work when cancelling/editing.
export class LatestPreview {
 #sequence=0;
 invalidate(){return ++this.#sequence;}
 async run(task,apply,reject){const sequence=this.invalidate();try{const result=await task();if(sequence===this.#sequence)apply(result);}catch(error){if(sequence===this.#sequence)reject(error);}}
}
