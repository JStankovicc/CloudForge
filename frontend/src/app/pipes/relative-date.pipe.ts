import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'relativeDate'
})
export class RelativeDatePipe implements PipeTransform {
  transform(date: Date | string): string {
    const now = new Date();
    const then = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return 'Upravo sada';
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `Pre ${diffInMinutes} ${this.getMinuteWord(diffInMinutes)}`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `Pre ${diffInHours} ${this.getHourWord(diffInHours)}`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 30) {
      return `Pre ${diffInDays} ${this.getDayWord(diffInDays)}`;
    }

    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths < 12) {
      return `Pre ${diffInMonths} ${this.getMonthWord(diffInMonths)}`;
    }

    const diffInYears = Math.floor(diffInMonths / 12);
    return `Pre ${diffInYears} ${this.getYearWord(diffInYears)}`;
  }

  private getMinuteWord(count: number): string {
    if (count === 1) return 'minut';
    if (count < 5) return 'minuta';
    return 'minuta';
  }

  private getHourWord(count: number): string {
    if (count === 1) return 'sat';
    if (count < 5) return 'sata';
    return 'sati';
  }

  private getDayWord(count: number): string {
    if (count === 1) return 'dan';
    return 'dana';
  }

  private getMonthWord(count: number): string {
    if (count === 1) return 'mesec';
    if (count < 5) return 'meseca';
    return 'meseci';
  }

  private getYearWord(count: number): string {
    if (count === 1) return 'godinu';
    if (count < 5) return 'godine';
    return 'godina';
  }
}

